const express = require('express');
const router = express.Router();
const { extractJobFromMessage } = require('../utils/jobExtractor');
const { jobs } = require('../data/jobs');

let incomingJobs = [];

router.post('/webhook', (req, res) => {
  try {
    const { From, Body, MediaUrl0 } = req.body;
    
    console.log(`📱 WhatsApp message from ${From}:`, Body?.substring(0, 100));

    if (!Body || Body.trim().length < 10) {
      return res.status(200).json({
        messaging_product: 'whatsapp',
        status: 'sent',
        messages: [{
          id: `msg_${Date.now()}`,
        }],
      });
    }

    const { success, data, errors } = extractJobFromMessage(Body);

    if (success) {
      const newJob = {
        id: `wa_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        ...data,
        source: 'whatsapp',
        from: From,
        receivedAt: new Date().toISOString(),
        approved: false,
        careersUrl: data.urls[0] || '',
      };

      incomingJobs.unshift(newJob);
      if (incomingJobs.length > 100) {
        incomingJobs = incomingJobs.slice(0, 100);
      }

      console.log('✅ Job extracted:', newJob.title, '| Company:', newJob.company);

      return res.status(200).json({
        messaging_product: 'whatsapp',
        status: 'sent',
        messages: [{
          id: `msg_${Date.now()}`,
        }],
      });
    } else {
      console.log('❌ Could not extract job:', errors);
    }

    res.status(200).json({
      messaging_product: 'whatsapp',
      status: 'sent',
    });
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(500).send('Error processing message');
  }
});

router.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  const VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN || 'scroll2jobs_verify_token';

  if (mode === 'subscribe' && token === VERIFY_TOKEN) {
    console.log('✅ WhatsApp webhook verified');
    res.status(200).send(challenge);
  } else {
    res.sendStatus(403);
  }
});

router.get('/jobs', (req, res) => {
  const pendingJobs = incomingJobs.filter(j => !j.approved);
  const approvedJobs = incomingJobs.filter(j => j.approved);
  
  res.json({
    pending: pendingJobs,
    approved: approvedJobs,
    total: incomingJobs.length,
  });
});

router.post('/approve/:jobId', (req, res) => {
  const { jobId } = req.params;
  const jobIndex = incomingJobs.findIndex(j => j.id === jobId);
  
  if (jobIndex === -1) {
    return res.status(404).json({ error: 'Job not found' });
  }

  incomingJobs[jobIndex].approved = true;
  
  const approvedJob = {
    ...incomingJobs[jobIndex],
    postedAt: 'Just now',
    logoColor: '#6C63FF',
  };
  
  jobs.unshift(approvedJob);

  res.json({ success: true, job: approvedJob });
});

router.delete('/:jobId', (req, res) => {
  const { jobId } = req.params;
  const initialLength = incomingJobs.length;
  incomingJobs = incomingJobs.filter(j => j.id !== jobId);
  
  res.json({ 
    success: incomingJobs.length < initialLength,
    remaining: incomingJobs.length 
  });
});

module.exports = router;
