package br.com.ibsystems.checkin.company;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface EstablishmentRepository extends JpaRepository<Establishment, UUID> {

    boolean existsByCnpj(String cnpj);

    boolean existsByCnpjAndIdNot(String cnpj, UUID id);

    List<Establishment> findAllByOrderByNameAsc();

    List<Establishment> findByCompanyIdOrderByNameAsc(UUID companyId);
}
