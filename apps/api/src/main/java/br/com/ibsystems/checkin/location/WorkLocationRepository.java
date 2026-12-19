package br.com.ibsystems.checkin.location;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface WorkLocationRepository extends JpaRepository<WorkLocation, UUID> {

    List<WorkLocation> findAllByOrderByNameAsc();

    List<WorkLocation> findByClientIdOrderByNameAsc(UUID clientId);

    @Query(value = """
                    select ST_Distance(center, ST_SetSRID(ST_MakePoint(:longitude, :latitude), 4326)::geography)
                    from {h-schema}work_locations
                    where id = :id
                    """, nativeQuery = true)
    Double distanceInMeters(UUID id, double latitude, double longitude);
}
