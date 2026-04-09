const extractJobFromMessage = (message) => {
  const text = message || '';
  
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

  const lines = text.split('\n').map(l => l.trim()).filter(l => l);
  
  if (lines.length > 0) {
    result.title = lines[0].substring(0, 75);
  }

  const patterns = {
    company: /(?:company|company name|org|organization)[\s:]+(.+)/i,
    location: /(?:location|place|city)[\s:]+(.+)/i,
    salary: /(?:salary|pay|compensation|ctc|stipend)[\s:]+(.+)/i,
    experience: /(?:experience|exp)[\s:]+(.+)/i,
    education: /(?:education|qualification|degree)[\s:]+(.+)/i,
    type: /(?:type|job type|employment)[\s:]+(.+)/i,
    vacancies: /(?:vacancy|vacancies|posts?|opening)[\s:]*(\d+)/i,
    email: /[\w.-]+@[\w.-]+\.\w+/g,
    phone: /(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g,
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
    if (patterns.type.test(line)) {
      const match = line.match(patterns.type);
      const typeValue = match[1].trim().toLowerCase();
      if (typeValue.includes('part')) result.employmentType = 'Part-time';
      else if (typeValue.includes('intern')) result.employmentType = 'Internship';
      else if (typeValue.includes('contract')) result.employmentType = 'Contract';
      else if (typeValue.includes('freelance')) result.employmentType = 'Freelance';
      else result.employmentType = 'Full-time';
    }
    if (patterns.vacancies.test(line)) {
      const match = line.match(patterns.vacancies);
      result.vacancy = match[1];
    }
  }

  result.emails = text.match(patterns.email) || [];
  result.phones = text.match(patterns.phone) || [];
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
    const locationKeywords = ['bangalore', 'mumbai', 'delhi', 'hyderabad', 'chennai', 'pune', 'remote', 'work from home', 'wfh'];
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
    if (!result.location && lines.length > 2) {
      for (let i = 1; i < lines.length; i++) {
        if (lines[i].length > 3 && lines[i].length < 30 && !lines[i].includes('@')) {
          result.location = lines[i];
          break;
        }
      }
    }
  }

  if (!result.salary) {
    const salaryRegexes = [
      /rs\.?\s*(\d+(?:\.\d+)?)\s*(lakh|lk|l|k|L|K)/gi,
      /₹\s*(\d+(?:\.\d+)?)\s*(lakh|lk|l|L)/gi,
      /(\d+(?:,\d+)*)\s*(?:k|k\/month|per month)/gi,
    ];
    
    for (const line of lines) {
      for (const regex of salaryRegexes) {
        const match = line.match(regex);
        if (match) {
          result.salary = match[0];
          break;
        }
      }
      if (result.salary) break;
    }
  }

  result.description = lines.slice(1).join('\n').substring(0, 500);

  const isValid = result.title.length > 3 && result.title.length <= 75;
  
  return {
    success: isValid,
    data: result,
    errors: isValid ? [] : ['Title is required and must be under 75 characters'],
  };
};

module.exports = { extractJobFromMessage };
