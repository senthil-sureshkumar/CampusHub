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
@Table(name = "achievements")
@Getter
@Setter
public class Achievement extends SocietyOwned<Achievement> {

    public enum Type { PROFESSIONAL, STUDENT }

    @NotBlank
    private String name;

    @NotNull
    @Enumerated(EnumType.STRING)
    private Type type;

    @Column(name = "achieved_on")
    private LocalDate date;

    @PositiveOrZero
    @Column(name = "amount_inr")
    private BigDecimal amountInr;

    @Column(name = "proof_file_name")
    private String proofFileName;

    @Override
    public void copyFrom(Achievement s) {
        this.name = s.name;
        this.type = s.type;
        this.date = s.date;
        this.amountInr = s.amountInr;
        this.proofFileName = s.proofFileName;
    }
}
