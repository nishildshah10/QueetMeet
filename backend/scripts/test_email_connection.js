
const nodemailer = require('nodemailer');
require('dotenv').config();

async function testEmail() {
    console.log('--- Email Connection Test ---');
    console.log('Testing with User:', process.env.EMAIL_USER);

    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
        },
    });

    try {
        // verify connection configuration
        await transporter.verify();
        console.log('✅ Success: Connection is valid. Your email and password are correct!');
    } catch (error) {
        console.error('❌ Error: Connection failed.');
        console.error('Message:', error.message);
        if (error.message.includes('Invalid login')) {
            console.log('\nSuggestion: It seems your App Password is incorrect or not set up.');
            console.log('1. Go to Google Account -> Security.');
            console.log('2. Enable 2-Step Verification.');
            console.log('3. Search for "App Passwords" and create a new one for "Mail".');
            console.log('4. Use that 16-character code in your .env file.');
        }
    }
}

testEmail();
