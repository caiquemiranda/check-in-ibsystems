package br.com.ibsystems.checkin.punch;

import jakarta.persistence.LockModeType;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface NsrSequenceRepository extends JpaRepository<NsrSequence, UUID> {

    @Modifying
    @Query(value = """
                    insert into {h-schema}nsr_sequences (establishment_id, last_nsr, last_hash)
                    values (:establishmentId, 0, :genesisHash)
                    on conflict (establishment_id) do nothing
                    """, nativeQuery = true)
    void createIfMissing(UUID establishmentId, String genesisHash);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from NsrSequence s where s.establishmentId = :establishmentId")
    Optional<NsrSequence> lock(UUID establishmentId);
}
