const express = require('express');
const router = express.Router();
const axios = require('axios');
const { addPendingJob, getPendingJobs, approveJob, rejectJob, getApprovedJobs } = require('../data/pendingJobs');

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_API = `https://api.telegram.org/bot${BOT_TOKEN}`;

const extractJobFromMessage = (text) => {
  if (!text) return null;
  
  const lines = text.split('\n').map(l => l.trim()).filter(l => l);
  if (lines.length < 2) return null;

  const result = {
    title: '',
    company: '',
    location: '',
    salary: '',
    employmentType: 'Full-time',
    eligibility: 'Open',
    experience: 'Fresher',
    description: '',
    raw: text,
  };

  result.title = lines[0].substring(0, 75);

  const patterns = {
    company: /(?:company|company name|org|organization)[\s:]+(.+)/i,
    location: /(?:location|place|city)[\s:]+(.+)/i,
    salary: /(?:salary|pay|compensation|ctc|stipend)[\s:]+(.+)/i,
    experience: /(?:experience|exp)[\s:]+(.+)/i,
    education: /(?:education|qualification|degree)[\s:]+(.+)/i,
    vacancies: /(?:vacancy|vacancies|posts?|opening)[\s:]*(\d+)/i,
    email: /[\w.-]+@[\w.-]+\.\w+/g,
    url: /https?:\/\/[^\s]+/g,
  };

  for (const line of lines) {
    if (patterns.company.test(line)) {
      const match = line.match(patterns.company);
      result.company = match[1].trim();
    }
    if (patterns.location.test(line)) {
      const match = line.match(patterns.location);
      result.location = match[1].trim();
    }
    if (patterns.salary.test(line)) {
      const match = line.match(patterns.salary);
      result.salary = match[1].trim();
    }
    if (patterns.experience.test(line)) {
      const match = line.match(patterns.experience);
      result.experience = match[1].trim();
    }
    if (patterns.education.test(line)) {
      const match = line.match(patterns.education);
      result.eligibility = match[1].trim();
    }
    if (patterns.vacancies.test(line)) {
      const match = line.match(patterns.vacancies);
      result.vacancy = match[1];
    }
  }

  result.emails = text.match(patterns.email) || [];
  result.urls = text.match(patterns.url) || [];

  if (!result.company && lines.length > 1) {
    for (let i = 1; i < Math.min(lines.length, 4); i++) {
      if (!lines[i].includes('@') && !lines[i].match(/^\d/) && !lines[i].includes('http')) {
        result.company = lines[i].substring(0, 50);
        break;
      }
    }
  }

  if (!result.location) {
    const locationKeywords = ['bangalore', 'mumbai', 'delhi', 'hyderabad', 'chennai', 'pune', 'remote', 'work from home', 'wfh', 'india'];
    for (const line of lines) {
      const lower = line.toLowerCase();
      for (const loc of locationKeywords) {
        if (lower.includes(loc)) {
          result.location = line;
          break;
        }
      }
      if (result.location) break;
    }
  }

  if (!result.salary) {
    const salaryMatch = text.match(/rs\.?\s*(\d+(?:,\d+)*(?:\.\d+)?)\s*(?:lakh|lk|l|k|L|K)?/i);
    if (salaryMatch) {
      result.salary = salaryMatch[0];
    }
  }

  if (!result.title || result.title.length < 5) {
    return null;
  }

  result.description = lines.slice(1).join('\n').substring(0, 500);

  return result;
};

const sendMessage = async (chatId, text) => {
  try {
    await axios.post(`${TELEGRAM_API}/sendMessage`, {
      chat_id: chatId,
      text: text,
      parse_mode: 'HTML',
    });
  } catch (error) {
    console.error('Failed to send Telegram message:', error.message);
  }
};

router.post('/webhook', async (req, res) => {
  try {
    const { message } = req.body;
    
    if (!message) {
      return res.sendStatus(200);
    }

    const chatId = message.chat.id;
    const text = message.text || '';
    const forwardedFrom = message.forward_from_chat?.title || message.forward_from?.first_name || 'Unknown';

    console.log(`📱 Telegram message from ${forwardedFrom}:`, text.substring(0, 100));

    if (!text || text.length < 20) {
      await sendMessage(chatId, 
        `👋 Hi! I'm Scroll2Jobs Bot.\n\n` +
        `Forward job listings to me and I'll add them to the app!\n\n` +
        `📋 <b>Job format:</b>\n` +
        `Company: Company Name\n` +
        `Location: City\n` +
        `Salary: ₹XX L/yr\n` +
        `Experience: X years\n` +
        `Education: Degree\n\n` +
        `I'll extract the details automatically! 🚀`
      );
      return res.sendStatus(200);
    }

    const extractedJob = extractJobFromMessage(text);

    if (extractedJob) {
      const jobData = {
        ...extractedJob,
        source: 'telegram',
        forwardedFrom: forwardedFrom,
        telegramChatId: chatId,
        logoColor: '#6C63FF',
        postedAt: 'Just now',
      };

      const savedJob = addPendingJob(jobData);

      await sendMessage(chatId,
        `✅ <b>Job Received!</b>\n\n` +
        `📌 <b>${savedJob.title}</b>\n` +
        `🏢 ${savedJob.company || 'Company not specified'}\n` +
        `📍 ${savedJob.location || 'Location not specified'}\n` +
        `💰 ${savedJob.salary || 'Salary not specified'}\n\n` +
        `⏳ Your job is pending admin review.\n` +
        `It will appear in the app once approved!`
      );

      console.log('✅ Job extracted and saved for review:', savedJob.title);
    } else {
      await sendMessage(chatId,
        `🤔 <b>Could not extract job details.</b>\n\n` +
        `Please make sure your message includes:\n` +
        `• Job title\n` +
        `• Company name\n` +
        `• Location\n` +
        `• Salary (optional)\n\n` +
        `Example:\n` +
        `Software Developer\n` +
        `Company: Tech Corp\n` +
        `Location: Bangalore\n` +
        `Salary: ₹8L/yr`
      );
    }

    res.sendStatus(200);
  } catch (error) {
    console.error('Telegram webhook error:', error);
    res.sendStatus(500);
  }
});

router.get('/pending', (req, res) => {
  const jobs = getPendingJobs();
  res.json({
    success: true,
    count: jobs.length,
    jobs: jobs,
  });
});

router.post('/approve/:jobId', (req, res) => {
  const { jobId } = req.params;
  const job = approveJob(jobId);
  
  if (!job) {
    return res.status(404).json({ success: false, error: 'Job not found' });
  }

  if (job.telegramChatId) {
    sendMessage(job.telegramChatId,
      `🎉 <b>Congratulations!</b>\n\n` +
      `Your job posting has been approved!\n\n` +
      `📌 ${job.title}\n` +
      `🏢 ${job.company}\n\n` +
      `It's now live on Scroll2Jobs! 🚀`
    );
  }

  res.json({ success: true, job: job });
});

router.post('/reject/:jobId', (req, res) => {
  const { jobId } = req.params;
  const success = rejectJob(jobId);
  
  res.json({ success: success });
});

router.get('/stats', (req, res) => {
  const pending = getPendingJobs();
  const approved = getApprovedJobs();
  
  res.json({
    success: true,
    stats: {
      pending: pending.length,
      approved: approved.length,
      total: pending.length + approved.length,
    },
  });
});

module.exports = router;
