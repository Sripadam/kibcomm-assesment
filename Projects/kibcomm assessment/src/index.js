require('dotenv').config();
const express = require('express');
const morgan = require('morgan');
const helmet = require('helmet');
const cors = require('cors');

const filesRouter = require('./routes/files');
const authMiddleware = require('./middleware/auth');

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('combined'));
app.use(authMiddleware);

// Health & readiness
app.get('/health', (req, res) => res.json({ status: 'ok', timestamp: Date.now() }));
app.get('/ready', (req, res) => res.json({ ready: true }));

app.use('/', filesRouter);

const port = process.env.PORT || 4000;
app.listen(port, () => {
  console.log(`File server running on port ${port}`);
});
