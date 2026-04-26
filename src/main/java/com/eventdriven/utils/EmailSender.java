package com.eventdriven.utils;

import jakarta.mail.*;
import jakarta.mail.internet.*;

import java.util.Properties;

/**
 * Utilitaire d'envoi d'email via SMTP (Gmail par défaut).
 *
 * ⚠️ Pour Gmail : activer la validation en 2 étapes puis générer
 * un "Mot de passe d'application" sur myaccount.google.com/apppasswords
 * et le coller dans APP_PASSWORD (pas ton vrai mot de passe).
 */
public class EmailSender {

    // ── Configuration SMTP ──────────────────────────────────────
    private static final String SMTP_HOST = "smtp.gmail.com";
    private static final String SMTP_PORT = "587";
    private static final String FROM_EMAIL = "yassirjaber4@gmail.com"; // ← à changer
    private static final String APP_PASSWORD = "yowz hioz ezux cmma"; // ← App Password Gmail
    // ────────────────────────────────────────────────────────────

    /**
     * Envoie un email texte simple.
     *
     * @param to      adresse destinataire
     * @param subject sujet de l'email
     * @param body    corps en texte brut
     */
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