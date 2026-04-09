let pendingJobs = [];
let approvedJobs = [];

const addPendingJob = (job) => {
  const newJob = {
    ...job,
    id: `tg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    receivedAt: new Date().toISOString(),
    status: 'pending',
  };
  pendingJobs.unshift(newJob);
  if (pendingJobs.length > 100) {
    pendingJobs = pendingJobs.slice(0, 100);
  }
  return newJob;
};

const getPendingJobs = () => {
  return pendingJobs;
};

const approveJob = (jobId) => {
  const index = pendingJobs.findIndex(j => j.id === jobId);
  if (index === -1) return null;
  
  const job = pendingJobs[index];
  job.status = 'approved';
  job.approvedAt = new Date().toISOString();
  
  approvedJobs.unshift(job);
  pendingJobs.splice(index, 1);
  
  return job;
};

const rejectJob = (jobId) => {
  const index = pendingJobs.findIndex(j => j.id === jobId);
  if (index === -1) return false;
  
  pendingJobs.splice(index, 1);
  return true;
};

const getApprovedJobs = () => {
  return approvedJobs;
};

const clearAll = () => {
  pendingJobs = [];
  approvedJobs = [];
};

module.exports = {
  addPendingJob,
  getPendingJobs,
  approveJob,
  rejectJob,
  getApprovedJobs,
  clearAll,
};
