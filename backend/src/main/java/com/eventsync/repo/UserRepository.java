package com.eventsync.repo;

import com.eventsync.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsernameIgnoreCase(String username);
    Optional<User> findByEmailIgnoreCase(String email);

    @Query("""
            select u
            from User u
            where u.active = true
              and (
                lower(u.username) like lower(concat('%', :query, '%'))
                or lower(coalesce(u.fullName, '')) like lower(concat('%', :query, '%'))
              )
            order by u.username asc
            """)
    List<User> searchActiveUsers(String query);
}
