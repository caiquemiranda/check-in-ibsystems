package br.com.ibsystems.checkin.company;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface CompanyRepository extends JpaRepository<Company, UUID> {

    boolean existsByCnpj(String cnpj);

    List<Company> findAllByOrderByLegalNameAsc();
}
