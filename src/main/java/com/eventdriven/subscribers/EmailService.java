package com.eventdriven.subscribers;

import com.eventdriven.core.Event;
import com.eventdriven.core.EventBus;
import com.eventdriven.core.Topics;
import com.eventdriven.utils.EmailSender;
import com.eventdriven.utils.UserRegistry;

import java.util.Map;

/**
 * SUBSCRIBER — EmailService
 * Utilise EmailSender pour envoyer de vrais emails et UserRegistry pour
 * résoudre les adresses.
 */
public class EmailService {
    private static final EmailService INSTANCE = new EmailService();
    private final EventBus bus = EventBus.getInstance();
    private final UserRegistry registry = UserRegistry.getInstance();

    private EmailService() {
    }

    public static EmailService getInstance() {
        return INSTANCE;
    }

    public void register() {
        bus.subscribe(Topics.USER_CREATED, this::onUserCreated);
        bus.subscribe(Topics.USER_DELETED, this::onUserDeleted);
        bus.subscribe(Topics.ORDER_PLACED, this::onOrderPlaced);
        bus.subscribe(Topics.ORDER_SHIPPED, this::onOrderShipped);
        bus.subscribe(Topics.ORDER_CANCELLED, this::onOrderCancelled);
        bus.subscribe(Topics.PAYMENT_DONE, this::onPaymentDone);
        bus.subscribe(Topics.PAYMENT_FAILED, this::onPaymentFailed);
        bus.subscribe(Topics.DELIVERY_COMPLETED, this::onDeliveryCompleted);

        System.out.println("[EmailService] ✅ Abonné à 8 topics");
    }

    private void onDeliveryCompleted(Event event) {
        Map<String, Object> p = event.payload();
        String to = registry.getEmail((String) p.get("userId"));
        EmailSender.send(to,
                "🎁 Votre commande est arrivée !",
                "Bonne nouvelle ! Votre commande " + p.get("orderId") + " vient d'être livrée à votre adresse. Bon appétit !");
    }

    private void onUserCreated(Event event) {
        Map<String, Object> p = event.payload();
        String userId = (String) p.get("userId");
        String email = (String) p.get("email");
        String name = (String) p.get("name");

        // On enregistre l'utilisateur dans le registre pour les futurs envois
        registry.registerUser(userId, email);

        EmailSender.send(email, "Bienvenue !", "Bonjour " + name + ", bienvenue sur notre plateforme !");
    }

    private void onUserDeleted(Event event) {
        Map<String, Object> p = event.payload();
        String email = (String) p.get("email");
        EmailSender.send(email, "Compte supprimé", "Votre compte a été supprimé. Raison : " + p.get("reason"));
    }

    private void onOrderPlaced(Event event) {
        Map<String, Object> p = event.payload();
        String to = registry.getEmail((String) p.get("userId"));
        EmailSender.send(to,
                "Confirmation commande " + p.get("orderId"),
                "Votre commande de " + p.get("total") + " € a bien été reçue. Merci !");
    }

    private void onOrderShipped(Event event) {
        Map<String, Object> p = event.payload();
        String to = registry.getEmail((String) p.get("userId"));
        EmailSender.send(to,
                "📦 Votre commande " + p.get("orderId") + " est expédiée",
                "Transporteur : " + p.get("carrier") + " | Numéro de suivi : " + p.get("trackingCode"));
    }

    private void onOrderCancelled(Event event) {
        Map<String, Object> p = event.payload();
        String to = registry.getEmail((String) p.get("userId"));
        EmailSender.send(to,
                "Commande " + p.get("orderId") + " annulée",
                "Votre commande a été annulée. Raison : " + p.get("reason"));
    }

    private void onPaymentDone(Event event) {
        Map<String, Object> p = event.payload();
        double amount = ((Number) p.get("amount")).doubleValue();
        String to = registry.getEmail((String) p.get("userId"));

        if (amount > 0) {
            EmailSender.send(to,
                    "Reçu de paiement",
                    "Votre paiement de " + amount + " € (" + p.get("method") + ") a été accepté. Merci !");
        }
    }

    private void onPaymentFailed(Event event) {
        Map<String, Object> p = event.payload();
        String to = registry.getEmail((String) p.get("userId"));
        EmailSender.send(to,
                "⚠️ Paiement refusé",
                "Votre paiement de " + p.get("amount") + " € a échoué : " + p.get("reason") + ". Veuillez réessayer.");
    }
}
