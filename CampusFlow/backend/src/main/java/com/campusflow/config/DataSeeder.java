package com.campusflow.config;

import com.campusflow.entity.*;
import com.campusflow.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class DataSeeder {

    @Bean
    public CommandLineRunner syncDemoPasswordHashes(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        return args -> {
            // Ensure seeded demo accounts can log in with Password@123 if initialized from SQL script
            userRepository.findAll().forEach(user -> {
                if (user.getEmail().endsWith("@campusflow.edu") && !passwordEncoder.matches("Password@123", user.getPasswordHash())) {
                    if (user.getId() != null && user.getId() <= 6) {
                        user.setPasswordHash(passwordEncoder.encode("Password@123"));
                        userRepository.save(user);
                    }
                }
            });
        };
    }
}
