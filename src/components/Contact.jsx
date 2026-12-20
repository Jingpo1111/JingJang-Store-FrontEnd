import { useState } from 'react';

const PUBLIC_KEY = 'NFPYtavChA35rx-xd';

export default function Contact() {
  const [sending, setSending] = useState(false);

  const send = (event) => {
    event.preventDefault();
    const form = event.target;
    setSending(true);
    // Loaded on first send: most visitors never use this form
    import('@emailjs/browser')
      .then(({ default: emailjs }) => emailjs.sendForm('service_jhndxtb', 'template_gxxvf9e', form, { publicKey: PUBLIC_KEY }))
      .then(() => {
        alert('សាររបស់អ្នកត្រូវបានផ្ញើ! Your message has been sent.');
        form.reset();
      })
      .catch(() => alert('មានបញ្ហា សូមព្យាយាមម្តងទៀត!'))
      .finally(() => setSending(false));
  };

  return (
    <div className="contact-container">
        <div className="contact-header">
            <h1>Contact Us</h1>
            <p>ទាក់ទងមកយើងខ្ញុំសម្រាប់ព័ត៌មានបន្ថែម ឬសួរសំណួរផ្សេងៗ</p>
        </div>

        <div className="contact-content">
            <form className="contact-form" onSubmit={send}>
                <input type="text" name="name" placeholder="ឈ្មោះរបស់អ្នក (Name)" required />
                <input type="email" name="email" placeholder="អ៊ីមែល (Email)" required />
                <input type="tel" name="phone" placeholder="លេខទូរស័ព្ទ (Phone Number)" required pattern="[0-9+ ]{8,15}" />
                <input type="hidden" name="title" value="New Contact Form Message" />
                <textarea name="message" placeholder="សាររបស់អ្នក (Message)" rows="5" required />
                <button type="submit" disabled={sending}>{sending ? '⏳ Sending...' : 'ផ្ញើសារ (Send Message)'}</button>
            </form>

            <div className="contact-info">
                <h2>ព័ត៌មានលម្អិត</h2>
                <p>📍 ទីតាំង: រាជធានីភ្នំពេញ, កម្ពុជា</p>
                <p>📞 ទូរស័ព្ទ: 016 44 16 53</p>
                <p>📧 អ៊ីមែល: <a href="mailto:phaijingpo016441653@gmail.com" target="_blank" rel="noreferrer">support@jingjang.com</a></p>
                <p>✈️ Telegram: <a href="https://t.me/Jingpophai" target="_blank" rel="noreferrer">PHAI JINGPO</a></p>
            </div>
        </div>
    </div>
  );
}
