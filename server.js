const express = require('express');
const path = require('path');
const app = express();
const port = process.env.PORT || 3000;
const staticPath = path.join(__dirname);

app.use(express.static(staticPath, { index: 'index.html' }));

app.use((req, res) => {
  const requestPath = req.path.replace(/^\/+/, '');

  if (req.path.endsWith('.onnx') || req.path.endsWith('.data')) {
    res.sendFile(path.join(staticPath, requestPath));
    return;
  }

  res.sendFile(path.join(staticPath, 'index.html'));
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});