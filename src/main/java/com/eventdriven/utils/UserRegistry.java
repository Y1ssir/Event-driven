package com.eventdriven.utils;

import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Registre en mémoire : userId → email
 * Utilisé par NotifHandler pour résoudre l'adresse email d'un utilisateur.
 */
public class UserRegistry {

    private static final UserRegistry INSTANCE = new UserRegistry();
    private final ConcurrentHashMap<String, String> emailByUserId = new ConcurrentHashMap<>();

    private UserRegistry() {
    }

    public static UserRegistry getInstance() {
        return INSTANCE;
    }

    /**
     * Enregistre l'email d'un utilisateur.
     * À appeler lors de la création d'un compte (événement USER_CREATED ou dans ton
     * UserService).
     */
    public void registerUser(String userId, String email) {
        emailByUserId.put(userId, email);
        System.out.println("[UserRegistry] 👤 Enregistré → userId=" + userId + " | email=" + email);
    }

    /**
     * Retourne l'email associé à un userId, ou un email par défaut si inconnu.
     */
    public String getEmail(String userId) {
        return emailByUserId.getOrDefault(userId, userId + "@example.com");
    }

    /**
     * Retourne l'email associé à un userId dans un Optional.
     */
    public Optional<String> getEmailOptional(String userId) {
        return Optional.ofNullable(emailByUserId.get(userId));
    }

    /**
     * Vérifie si un utilisateur est connu.
     */
    public boolean exists(String userId) {
        return emailByUserId.containsKey(userId);
    }
}