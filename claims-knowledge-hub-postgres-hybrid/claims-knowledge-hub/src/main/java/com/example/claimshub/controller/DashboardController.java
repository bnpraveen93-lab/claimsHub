package com.example.claimshub.controller;
import com.example.claimshub.service.DashboardService;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
@RestController @RequestMapping("/api/dashboard")
public class DashboardController {
 private final DashboardService service; public DashboardController(DashboardService service){this.service=service;}
 @GetMapping public Map<String,Object> get(){return service.metrics();}
}
