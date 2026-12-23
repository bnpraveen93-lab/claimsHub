package com.example.claimshub.repository;

import com.example.claimshub.entity.Claim;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ClaimRepository extends JpaRepository<Claim, Long> {
    Optional<Claim> findByClaimNumber(String claimNumber);
    List<Claim> findByStatusIgnoreCase(String status);
    List<Claim> findByStatusIgnoreCaseAndLossTypeIgnoreCase(String status, String lossType);
}
