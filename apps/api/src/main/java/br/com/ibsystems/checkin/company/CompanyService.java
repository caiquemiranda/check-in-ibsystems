package br.com.ibsystems.checkin.company;

import br.com.ibsystems.checkin.company.Establishment.EstablishmentData;
import br.com.ibsystems.checkin.shared.domain.ActivityStatus;
import br.com.ibsystems.checkin.shared.validation.Cnpj;
import br.com.ibsystems.checkin.shared.web.BusinessRuleException;
import br.com.ibsystems.checkin.shared.web.ResourceNotFoundException;
import java.time.Clock;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class CompanyService implements EstablishmentDirectory {

    private final CompanyRepository companies;
    private final EstablishmentRepository establishments;
    private final Clock clock;

    CompanyService(CompanyRepository companies, EstablishmentRepository establishments, Clock clock) {
        this.companies = companies;
        this.establishments = establishments;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    List<Company> listCompanies() {
        return companies.findAllByOrderByLegalNameAsc();
    }

    @Transactional(readOnly = true)
    Company getCompany(UUID id) {
        return companies.findById(id).orElseThrow(() -> new ResourceNotFoundException("Empresa não encontrada."));
    }

    @Transactional
    Company createCompany(String legalName, String tradeName, String cnpj) {
        if (companies.existsByCnpj(Cnpj.normalize(cnpj))) {
            throw BusinessRuleException.conflict("duplicate_cnpj", "Já existe uma empresa com este CNPJ.");
        }
        return companies.save(new Company(legalName, tradeName, cnpj, clock.instant()));
    }

    @Transactional
    Company updateCompany(UUID id, String legalName, String tradeName, ActivityStatus status) {
        var company = getCompany(id);
        company.update(legalName, tradeName, status, clock.instant());
        return company;
    }

    @Transactional(readOnly = true)
    List<Establishment> listEstablishments(UUID companyId) {
        return companyId == null
                ? establishments.findAllByOrderByNameAsc()
                : establishments.findByCompanyIdOrderByNameAsc(companyId);
    }

    @Transactional(readOnly = true)
    Establishment getEstablishment(UUID id) {
        return establishments
                .findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Estabelecimento não encontrado."));
    }

    @Transactional
    Establishment createEstablishment(UUID companyId, EstablishmentData data) {
        var company = companies
                .findById(companyId)
                .orElseThrow(() -> BusinessRuleException.unprocessable("unknown_company", "Empresa não encontrada."));
        if (company.getStatus() != ActivityStatus.ACTIVE) {
            throw BusinessRuleException.unprocessable("inactive_company", "A empresa está inativa.");
        }
        if (hasCnpj(data) && establishments.existsByCnpj(Cnpj.normalize(data.cnpj()))) {
            throw duplicateEstablishmentCnpj();
        }
        return establishments.save(new Establishment(companyId, data, clock.instant()));
    }

    @Transactional
    Establishment updateEstablishment(UUID id, EstablishmentData data, ActivityStatus status) {
        var establishment = getEstablishment(id);
        if (hasCnpj(data) && establishments.existsByCnpjAndIdNot(Cnpj.normalize(data.cnpj()), id)) {
            throw duplicateEstablishmentCnpj();
        }
        establishment.update(data, status, clock.instant());
        return establishment;
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<EstablishmentReference> findActive(UUID establishmentId) {
        return establishments
                .findById(establishmentId)
                .filter(establishment -> establishment.getStatus() == ActivityStatus.ACTIVE)
                .map(establishment -> new EstablishmentReference(
                        establishment.getId(),
                        establishment.getCompanyId(),
                        establishment.getName(),
                        establishment.getTimeZone()));
    }

    private static boolean hasCnpj(EstablishmentData data) {
        return data.cnpj() != null && !data.cnpj().isBlank();
    }

    private static BusinessRuleException duplicateEstablishmentCnpj() {
        return BusinessRuleException.conflict("duplicate_cnpj", "Já existe um estabelecimento com este CNPJ.");
    }
}
