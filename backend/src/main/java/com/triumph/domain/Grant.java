package com.triumph.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "grants")
@Getter
@Setter
public class Grant extends SocietyOwned {

    public enum Type { APPLIED, RECEIVED }

    @Enumerated(EnumType.STRING)
    private Type type;

    private String name;

    @Column(name = "applied_date")
    private LocalDate appliedDate;

    @Column(name = "received_date")
    private LocalDate receivedDate;

    @Column(name = "amount_inr")
    private BigDecimal amountInr;

    @Column(name = "proof_file_name")
    private String proofFileName;

    @Column(name = "proof_file_key")
    private String proofFileKey;
}
