
const nodemailer = require('nodemailer');
require('dotenv').config();

async function main() {
    const user = process.env.EMAIL_USER;
    const pass = process.env.EMAIL_PASS;

    console.log('Sending email...');
    if (user) {
        console.log(`Using user: ${user}`);
        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: { user, pass },
        });

        try {
            const info = await transporter.sendMail({
                from: user,
                to: user, // Send to self
                subject: "Test Email",
                text: "It works!",
            });
            console.log("Message sent to self: %s", info.messageId);
        } catch (error) {
            console.error("Error sending email:", error);
        }
    } else {
        console.log('No user/pass provided; using Ethereal test account...');
        const testAccount = await nodemailer.createTestAccount();
        const transporter = nodemailer.createTransport({
            host: 'smtp.ethereal.email',
            port: 587,
            secure: false,
            auth: {
                user: testAccount.user,
                pass: testAccount.pass,
            },
        });

        try {
            const info = await transporter.sendMail({
                from: '"Test App" <foo@example.com>',
                to: "bar@example.com",
                subject: "Hello ✔",
                text: "Hello world?",
                html: "<b>Hello world?</b>",
            });
            console.log("Message sent: %s", info.messageId);
            console.log("Preview URL: %s", nodemailer.getTestMessageUrl(info));
        } catch (error) {
            console.error("Error sending simulated email:", error);
        }
    }
}

main().catch(console.error);
