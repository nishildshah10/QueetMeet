
import twilio from 'twilio';

// Lib for sending SMS notifications
export async function sendSMS(to: string, message: string) {
    if (!to) return;

    const accountSid = process.env.TWILIO_SID;
    const authToken = process.env.TWILIO_TOKEN;
    const fromNumber = process.env.TWILIO_FROM;

    if (accountSid && authToken && fromNumber) {
        try {
            console.log(`\n--- SENDING REAL SMS via Twilio ---`);
            const client = twilio(accountSid, authToken);

            const response = await client.messages.create({
                body: message,
                from: fromNumber,
                to: to
            });

            console.log(`Twilio Message SID: ${response.sid}`);
            console.log(`------------------------------------\n`);
        } catch (error: any) {
            console.error('\n--- FAILED TO SEND TWILIO SMS ---');
            console.error(error.message);
            console.error('---------------------------------\n');
        }
    } else {
        // Fallback to console mock if credentials aren't set
        console.log(`\n--- SENDING MOCK SMS --- (Set TWILIO_SID, TWILIO_TOKEN, TWILIO_FROM in .env to send real SMS)`);
        console.log(`To: ${to}`);
        console.log(`Message: ${message}`);
        console.log(`------------------------\n`);
    }
}
