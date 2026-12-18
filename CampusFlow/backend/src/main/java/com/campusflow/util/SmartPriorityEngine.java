package com.campusflow.util;

import com.campusflow.entity.ComplaintCategory;
import com.campusflow.entity.Priority;
import com.campusflow.entity.SeverityLevel;
import org.springframework.stereotype.Component;

@Component
public class SmartPriorityEngine {

    public Priority suggestPriority(ComplaintCategory category, SeverityLevel severity) {
        Priority base = category.getDefaultPriority();
        if (severity == null) {
            return base;
        }
        return switch (severity) {
            case EMERGENCY -> Priority.CRITICAL;
            case MAJOR -> (base == Priority.CRITICAL || base == Priority.HIGH) ? Priority.CRITICAL : Priority.HIGH;
            case MODERATE -> base;
            case MINOR -> (base == Priority.CRITICAL) ? Priority.HIGH : Priority.LOW;
        };
    }
}
