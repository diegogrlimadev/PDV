package com.github.diegogrlimadev.app.features.users.repositories;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.github.diegogrlimadev.app.features.users.models.UserInvitation;
import jakarta.persistence.LockModeType;

public interface UserInvitationRepository extends JpaRepository<UserInvitation, UUID> {

    /** Trava a linha para o convite não ser aceito duas vezes ao mesmo tempo. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<UserInvitation> findByTokenHash(String tokenHash);

    /** Um convite novo invalida os anteriores ainda não usados. */
    @Modifying
    @Query("delete from UserInvitation i where i.user.id = :userId and i.acceptedAt is null")
    void deletePendingByUserId(@Param("userId") UUID userId);
}
