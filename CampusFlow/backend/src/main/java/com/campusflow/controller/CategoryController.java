package com.campusflow.controller;

import com.campusflow.dto.ApiResponse;
import com.campusflow.entity.ComplaintCategory;
import com.campusflow.repository.ComplaintCategoryRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/categories")
public class CategoryController {

    private final ComplaintCategoryRepository categoryRepository;

    public CategoryController(ComplaintCategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<ComplaintCategory>>> listCategories() {
        return ResponseEntity.ok(ApiResponse.ok("Categories loaded.", categoryRepository.findAll()));
    }
}
