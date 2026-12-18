package com.campusflow.service.impl;

import com.campusflow.dto.ComplaintDto;
import com.campusflow.dto.FeedbackDto;
import com.campusflow.entity.Complaint;
import com.campusflow.entity.ComplaintStatus;
import com.campusflow.entity.Feedback;
import com.campusflow.exception.BadRequestException;
import com.campusflow.exception.ResourceNotFoundException;
import com.campusflow.exception.UnauthorizedException;
import com.campusflow.repository.ComplaintRepository;
import com.campusflow.repository.FeedbackRepository;
import com.campusflow.service.FeedbackService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class FeedbackServiceImpl implements FeedbackService {

    private final FeedbackRepository feedbackRepository;
    private final ComplaintRepository complaintRepository;

    public FeedbackServiceImpl(FeedbackRepository feedbackRepository, ComplaintRepository complaintRepository) {
        this.feedbackRepository = feedbackRepository;
        this.complaintRepository = complaintRepository;
    }

    @Override
    @Transactional
    public ComplaintDto.FeedbackItem submitFeedback(String actorEmail, FeedbackDto.CreateFeedbackRequest request) {
        Complaint complaint = complaintRepository.findById(request.getComplaintId())
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found."));
        String ownerEmail = complaint.getSubmittedByUser() != null
                ? complaint.getSubmittedByUser().getEmail()
                : (complaint.getStudent() != null ? complaint.getStudent().getUser().getEmail() : null);
        if (ownerEmail == null || !ownerEmail.equalsIgnoreCase(actorEmail)) {
            throw new UnauthorizedException("You can only rate your own resolved complaints.");
        }
        if (complaint.getStatus() != ComplaintStatus.RESOLVED) {
            throw new BadRequestException("Feedback can only be submitted for resolved complaints.");
        }
        if (feedbackRepository.existsByComplaintId(complaint.getId())) {
            throw new BadRequestException("Feedback has already been submitted for this complaint.");
        }

        Feedback feedback = new Feedback();
        feedback.setComplaint(complaint);
        feedback.setStudent(complaint.getStudent());
        feedback.setSubmittedByUser(complaint.getSubmittedByUser() != null
                ? complaint.getSubmittedByUser()
                : (complaint.getStudent() != null ? complaint.getStudent().getUser() : null));
        feedback.setRating(request.getRating());
        feedback.setComments(request.getComments());
        feedback = feedbackRepository.save(feedback);

        ComplaintDto.FeedbackItem item = new ComplaintDto.FeedbackItem();
        item.id = feedback.getId();
        item.rating = feedback.getRating();
        item.comments = feedback.getComments();
        item.createdAt = feedback.getCreatedAt();
        return item;
    }
}
