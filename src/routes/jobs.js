const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const {
  getJobs,
  getJobById,
  saveJob,
  unsaveJob,
  getSavedJobs,
  applyJob,
} = require('../controllers/jobsController');

router.get('/', getJobs);
router.get('/saved', authMiddleware, getSavedJobs);
router.get('/:id', getJobById);
router.post('/save', authMiddleware, saveJob);
router.delete('/save/:jobId', authMiddleware, unsaveJob);
router.post('/apply', authMiddleware, applyJob);

module.exports = router;
