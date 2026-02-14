
const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');

// Manually read .env to be 100% sure
const envPath = path.join(__dirname, '.env');
const envContent = fs.readFileSync(envPath, 'utf8');
const userMatch = envContent.match(/EMAIL_USER="(.+)"/);
const passMatch = envContent.match(/EMAIL_PASS="(.+)"/);

const user = userMatch ? userMatch[1] : null;
const pass = passMatch ? passMatch[1] : null;

async function testEmail() {
    console.log('--- FINAL TEST ---');
    console.log('User:', user);
    if (pass === '1122334455667788') {
        console.log('❌ ERROR: You are still using the placeholder password "1122334455667788".');
        console.log('Please replace it with your REAL 16-character App Password from Google.');
        return;
    }

    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: { user, pass },
    });

    try {
        await transporter.verify();
        console.log('✅ SUCCESS: Your credentials are CORRECT and the app can now send emails!');
    } catch (error) {
        console.log('❌ FAILED: Still getting error ->', error.message);
    }
}

testEmail();
