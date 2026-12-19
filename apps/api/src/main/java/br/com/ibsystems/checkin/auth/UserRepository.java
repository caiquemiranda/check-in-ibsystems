package br.com.ibsystems.checkin.auth;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<User, UUID> {

    Optional<User> findByCpf(String cpf);

    Optional<User> findByRegistration(String registration);

    boolean existsByCpf(String cpf);

    boolean existsByRegistration(String registration);

    boolean existsByRegistrationAndIdNot(String registration, UUID id);
}
