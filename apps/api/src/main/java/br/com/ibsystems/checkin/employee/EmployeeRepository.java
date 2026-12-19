package br.com.ibsystems.checkin.employee;

import br.com.ibsystems.checkin.shared.domain.ActivityStatus;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface EmployeeRepository extends JpaRepository<Employee, UUID> {

    Optional<Employee> findByUserId(UUID userId);

    boolean existsByPis(String pis);

    boolean existsByPisAndIdNot(String pis, UUID id);

    @Query("""
            select e from Employee e
            where (:search = ''
                    or lower(e.fullName) like lower(concat('%', :search, '%'))
                    or e.cpf like concat('%', :search, '%')
                    or lower(e.registration) like lower(concat('%', :search, '%')))
              and (:establishmentId is null or e.establishmentId = :establishmentId)
              and (:status is null or e.status = :status)
            """)
    Page<Employee> search(String search, UUID establishmentId, ActivityStatus status, Pageable pageable);
}
