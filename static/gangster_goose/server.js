const express = require('express');
const path = require('path');
const app = express();

// Serve all static assets (images, JS, CSS)
app.use(express.static(path.join(__dirname)));

// SPA fallback for HTML5 routing – only GET requests!
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));