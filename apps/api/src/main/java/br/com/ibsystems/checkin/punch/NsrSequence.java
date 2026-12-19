package br.com.ibsystems.checkin.punch;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "nsr_sequences")
class NsrSequence {

    static final String GENESIS_HASH = "0".repeat(64);

    @Id
    @Column(name = "establishment_id")
    private UUID establishmentId;

    @Column(name = "last_nsr", nullable = false)
    private long lastNsr;

    @Column(name = "last_hash", nullable = false)
    private String lastHash;

    protected NsrSequence() {}

    long next() {
        return lastNsr + 1;
    }

    String lastHash() {
        return lastHash;
    }

    void advance(long nsr, String hash) {
        this.lastNsr = nsr;
        this.lastHash = hash;
    }
}
