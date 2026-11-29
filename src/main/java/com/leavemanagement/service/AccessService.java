package com.leavemanagement.service;

import com.leavemanagement.entity.Employee;
import com.leavemanagement.exception.NotAuthorizedException;
import com.leavemanagement.exception.ResourceNotFoundException;
import com.leavemanagement.repository.EmployeeRepository;
import com.leavemanagement.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** "Own data only" rules shared by several services. */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AccessService {

    private final EmployeeRepository employeeRepository;

    /** Allowed: an admin, the employee themselves, or the employee's reporting manager. */
    public void requireCanView(CurrentUser user, Long targetEmployeeId) {
        if (user.isAdmin()) {
            return;
        }
        if (user.empId() != null) {
            if (user.empId().equals(targetEmployeeId)) {
                return;
            }
            Employee target = employeeRepository.findById(targetEmployeeId)
                    .orElseThrow(() -> new ResourceNotFoundException("Employee not found with id " + targetEmployeeId));
            if (target.getManager() != null && target.getManager().getEmpId().equals(user.empId())) {
                return;
            }
        }
        throw new NotAuthorizedException("You are not allowed to view this employee's leave data");
    }
}
