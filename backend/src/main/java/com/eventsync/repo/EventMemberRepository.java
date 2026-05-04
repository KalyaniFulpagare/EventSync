package com.eventsync.repo;

import com.eventsync.model.Event;
import com.eventsync.model.EventMember;
import com.eventsync.model.MemberStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface EventMemberRepository extends JpaRepository<EventMember, Long> {
    List<EventMember> findByEventIdOrderByCreatedAtAsc(Long eventId);
    Optional<EventMember> findByEventIdAndUserId(Long eventId, Long userId);
    long countByEventIdAndStatus(Long eventId, MemberStatus status);
    boolean existsByEventIdAndUserIdAndStatus(Long eventId, Long userId, MemberStatus status);
    List<EventMember> findByUserIdAndStatusOrderByCreatedAtDesc(Long userId, MemberStatus status);

    @Query("""
            select m.event
            from EventMember m
            where m.user.id = :userId and m.status = com.eventsync.model.MemberStatus.ACCEPTED
            order by m.event.startAt asc
            """)
    List<Event> findAcceptedEventsForUser(Long userId);
}
