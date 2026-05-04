package com.eventsync.repo;

import com.eventsync.model.Task;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TaskRepository extends JpaRepository<Task, Long> {
    List<Task> findByEventIdOrderByDueAtAscIdAsc(Long eventId);
    List<Task> findByAssigneeIdOrderByDueAtAscIdAsc(Long assigneeId);
    long countByEventId(Long eventId);
}
