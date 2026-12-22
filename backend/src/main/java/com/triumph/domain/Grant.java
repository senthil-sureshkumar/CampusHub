package com.triumph.domain;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "grants")
@Getter
@Setter
public class Grant extends SocietyOwned<Grant> {

    public enum Type { APPLIED, RECEIVED }

    @NotNull
    @Enumerated(EnumType.STRING)
    private Type type;

    @NotBlank
    private String name;

    @Column(name = "applied_date")
    private LocalDate appliedDate;

    @Column(name = "received_date")
    private LocalDate receivedDate;

    @PositiveOrZero
    @Column(name = "amount_inr")
    private BigDecimal amountInr;

    @Column(name = "proof_file_name")
    private String proofFileName;

    @Override
    public void copyFrom(Grant s) {
        this.type = s.type;
        this.name = s.name;
        this.appliedDate = s.appliedDate;
        this.receivedDate = s.receivedDate;
        this.amountInr = s.amountInr;
        this.proofFileName = s.proofFileName;
    }
}
