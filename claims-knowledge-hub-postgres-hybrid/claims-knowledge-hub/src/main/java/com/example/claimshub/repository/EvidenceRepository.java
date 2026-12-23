package com.example.claimshub.repository;

import com.example.claimshub.entity.Evidence;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface EvidenceRepository extends JpaRepository<Evidence, Long> {
    List<Evidence> findByClaim_IdOrderByRecordedAtDesc(Long claimId);
    List<Evidence> findByClaim_IdInOrderByRecordedAtDesc(List<Long> claimIds);
}
