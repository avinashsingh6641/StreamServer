const express = require('express');

const app = express();
const PORT = 3000;

const mediaRoutes = require('./src/routes/mediaRoutes');

app.use(express.json());
app.use(express.static('public'));
app.get('/api/health', (req, res) => {
    res.status(200).json({
        application: 'Pocket Media Server',
        status: 'running',
        timestamp: new Date().toISOString()
    });
});

app.use('/api', mediaRoutes);

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Media Server running on port ${PORT}`);
});


