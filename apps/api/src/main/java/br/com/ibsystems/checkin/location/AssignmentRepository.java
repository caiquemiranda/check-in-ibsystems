package br.com.ibsystems.checkin.location;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface AssignmentRepository extends JpaRepository<Assignment, UUID> {

    List<Assignment> findByEmployeeIdOrderByValidFromDesc(UUID employeeId);

    List<Assignment> findByWorkLocationIdOrderByValidFromDesc(UUID workLocationId);

    List<Assignment> findByEmployeeIdAndWorkLocationId(UUID employeeId, UUID workLocationId);

    @Query(value = """
                    select wl.id as workLocationId,
                           case when :hasPoint
                                then ST_Distance(wl.center,
                                        ST_SetSRID(ST_MakePoint(:longitude, :latitude), 4326)::geography)
                           end as distanceMeters
                    from {h-schema}employee_locations el
                    join {h-schema}work_locations wl on wl.id = el.work_location_id
                    where el.employee_id = :employeeId
                      and el.valid_from <= :date
                      and (el.valid_until is null or el.valid_until >= :date)
                      and wl.status = 'ACTIVE'
                      and wl.valid_from <= :date
                      and (wl.valid_until is null or wl.valid_until >= :date)
                    order by distanceMeters nulls last, wl.name
                    limit 1
                    """, nativeQuery = true)
    Optional<NearestWorkplace> findNearestActiveWorkplace(
            UUID employeeId, LocalDate date, boolean hasPoint, double latitude, double longitude);

    interface NearestWorkplace {

        UUID getWorkLocationId();

        Double getDistanceMeters();
    }
}
