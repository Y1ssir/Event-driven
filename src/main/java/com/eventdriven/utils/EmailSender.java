package com.eventdriven.utils;

import jakarta.mail.*;
import jakarta.mail.internet.*;

import java.util.Properties;


public class EmailSender {

    private static final String SMTP_HOST = "smtp.gmail.com";
    private static final String SMTP_PORT = "587";
    private static final String FROM_EMAIL = "yassirjaber4@gmail.com";
    private static final String APP_PASSWORD = "xxxxxxxxx";
    public static void send(String to, String subject, String body) {
        Properties props = new Properties();
        props.put("mail.smtp.auth", "true");
        props.put("mail.smtp.starttls.enable", "true");
        props.put("mail.smtp.host", SMTP_HOST);
        props.put("mail.smtp.port", SMTP_PORT);

        Session session = Session.getInstance(props, new Authenticator() {
            @Override
            protected PasswordAuthentication getPasswordAuthentication() {
                return new PasswordAuthentication(FROM_EMAIL, APP_PASSWORD);
            }
        });

        try {
            Message message = new MimeMessage(session);
            message.setFrom(new InternetAddress(FROM_EMAIL));
            message.setRecipients(Message.RecipientType.TO, InternetAddress.parse(to));
            message.setSubject(subject);
            message.setText(body);

            Transport.send(message);
            System.out.println("[EmailSender] ✅ Email envoyé → " + to + " | Sujet : " + subject);

        } catch (MessagingException e) {
            System.err.println("[EmailSender] ❌ Échec envoi vers " + to + " : " + e.getMessage());
        }
    }
}
