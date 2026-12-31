package com.medcare.hms.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "doctors")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Doctor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "specialty_id", nullable = false)
    private Specialty specialty;

    @Column(name = "degree_title", nullable = false, length = 120)
    private String degreeTitle;

    @Column(name = "experience_years", nullable = false)
    private Integer experienceYears;

    @Column(name = "room_number", nullable = false, length = 40)
    private String roomNumber;

    @Column(name = "bio_vi", nullable = false, length = 1000)
    private String bioVi;

    @Column(nullable = false, precision = 3, scale = 2)
    @Builder.Default
    private BigDecimal rating = new BigDecimal("4.90");

    @Column(name = "available_slots_csv", nullable = false, length = 500)
    private String availableSlotsCsv;
}
