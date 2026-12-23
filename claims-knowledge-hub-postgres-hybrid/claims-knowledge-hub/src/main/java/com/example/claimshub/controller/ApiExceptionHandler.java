package com.example.claimshub.controller;
import com.example.claimshub.service.ResourceNotFoundException;
import com.example.claimshub.service.ClaimsAiException;
import org.springframework.http.*;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import java.time.OffsetDateTime;
import java.util.*;
@RestControllerAdvice
public class ApiExceptionHandler {
 @ExceptionHandler(ResourceNotFoundException.class) public ResponseEntity<?> notFound(RuntimeException ex){return response(HttpStatus.NOT_FOUND,ex.getMessage());}
 @ExceptionHandler(IllegalArgumentException.class) public ResponseEntity<?> badRequest(RuntimeException ex){return response(HttpStatus.BAD_REQUEST,ex.getMessage());}
 @ExceptionHandler(MethodArgumentNotValidException.class) public ResponseEntity<?> validation(MethodArgumentNotValidException ex){return response(HttpStatus.BAD_REQUEST,"Request validation failed");}
 @ExceptionHandler(ClaimsAiException.class) public ResponseEntity<?> claimsAi(ClaimsAiException ex){return response(ex.getStatus(),ex.getMessage());}
 private ResponseEntity<?> response(HttpStatus status,String message){return ResponseEntity.status(status).body(Map.of("timestamp",OffsetDateTime.now(),"status",status.value(),"error",status.getReasonPhrase(),"message",message));}
}
