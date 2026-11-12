package com.example.demo.security;

import java.util.ArrayList;
import java.util.List;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import com.example.demo.model.Employee;
import com.example.demo.model.User;
import com.example.demo.repository.EmployeeRepository;
import com.example.demo.repository.UserRepository;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;
    private final EmployeeRepository employeeRepository;

    public CustomUserDetailsService(UserRepository userRepository, EmployeeRepository employeeRepository) {
        this.userRepository = userRepository;
        this.employeeRepository = employeeRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String identifier) throws UsernameNotFoundException {
        if (identifier == null || identifier.isBlank()) {
            throw new UsernameNotFoundException("Identifier cannot be empty");
        }

        String trimmed = identifier.trim();

        User user = userRepository.findByUsername(trimmed)
                .or(() -> userRepository.findByEmail(trimmed.toLowerCase()))
                .or(() -> employeeRepository.findOptionalByEmpCode(trimmed.toUpperCase()).map(Employee::getUser))
                .or(() -> employeeRepository.findOptionalByEmpCode(trimmed).map(Employee::getUser))
                .or(() -> employeeRepository.findByEmail(trimmed.toLowerCase()).map(Employee::getUser))
                .orElseThrow(() -> new UsernameNotFoundException("User not found with identifier: " + identifier));

        List<GrantedAuthority> authorities = new ArrayList<>();
        String roleStr = user.getRole() != null ? user.getRole().name() : "ROLE_EMPLOYEE";
        authorities.add(new SimpleGrantedAuthority(roleStr));
        if (roleStr.startsWith("ROLE_")) {
            authorities.add(new SimpleGrantedAuthority(roleStr.substring(5)));
        } else {
            authorities.add(new SimpleGrantedAuthority("ROLE_" + roleStr));
        }

        return new org.springframework.security.core.userdetails.User(
                user.getUsername(),
                user.getPassword(),
                user.isActive(),
                true,
                true,
                true,
                authorities
        );
    }
}
