package com.triumph.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "achievements")
@Getter
@Setter
public class Achievement extends SocietyOwned {

    public enum Type { PROFESSIONAL, STUDENT }

    private String name;

    @Enumerated(EnumType.STRING)
    private Type type;

    @Column(name = "achieved_on")
    private LocalDate date;

    @Column(name = "amount_inr")
    private BigDecimal amountInr;

    @Column(name = "proof_file_name")
    private String proofFileName;

    @Column(name = "proof_file_key")
    private String proofFileKey;
}
