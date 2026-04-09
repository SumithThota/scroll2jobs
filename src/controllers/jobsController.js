const { jobs } = require('../data/jobs');
const { getUsers } = require('./authController');

function getJobs(req, res) {
  const { search, type, remote, experience, location, page = 1, limit = 10 } = req.query;
  let filtered = [...jobs];

  if (search) {
    const q = search.toLowerCase();
    filtered = filtered.filter(j =>
      j.title.toLowerCase().includes(q) ||
      j.company.toLowerCase().includes(q) ||
      j.skills.some(s => s.toLowerCase().includes(q))
    );
  }
  if (type) filtered = filtered.filter(j => j.type === type);
  if (remote === 'true') filtered = filtered.filter(j => j.remote);
  if (experience) filtered = filtered.filter(j => j.experience === experience);
  if (location) filtered = filtered.filter(j => j.location.toLowerCase().includes(location.toLowerCase()));

  const start = (parseInt(page) - 1) * parseInt(limit);
  const paginated = filtered.slice(start, start + parseInt(limit));

  res.json({
    total: filtered.length,
    page: parseInt(page),
    limit: parseInt(limit),
    jobs: paginated,
  });
}

function getJobById(req, res) {
  const job = jobs.find(j => j.id === req.params.id);
  if (!job) return res.status(404).json({ error: 'Job not found' });
  res.json(job);
}

function saveJob(req, res) {
  const users = getUsers();
  const user = users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const { jobId } = req.body;
  if (!jobId) return res.status(400).json({ error: 'jobId required' });

  if (!user.savedJobs.includes(jobId)) user.savedJobs.push(jobId);
  res.json({ savedJobs: user.savedJobs });
}

function unsaveJob(req, res) {
  const users = getUsers();
  const user = users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  user.savedJobs = user.savedJobs.filter(id => id !== req.params.jobId);
  res.json({ savedJobs: user.savedJobs });
}

function getSavedJobs(req, res) {
  const users = getUsers();
  const user = users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const saved = jobs.filter(j => user.savedJobs.includes(j.id));
  res.json(saved);
}

function applyJob(req, res) {
  const users = getUsers();
  const user = users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const { jobId } = req.body;
  if (!jobId) return res.status(400).json({ error: 'jobId required' });

  const job = jobs.find(j => j.id === jobId);
  if (!job) return res.status(404).json({ error: 'Job not found' });

  if (!user.appliedJobs.includes(jobId)) user.appliedJobs.push(jobId);
  res.json({ message: `Applied to ${job.title} at ${job.company}`, appliedJobs: user.appliedJobs });
}

module.exports = { getJobs, getJobById, saveJob, unsaveJob, getSavedJobs, applyJob };
