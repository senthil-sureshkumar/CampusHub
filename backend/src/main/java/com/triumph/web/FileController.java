package com.triumph.web;

import com.triumph.domain.Role;
import com.triumph.domain.StoredFile;
import com.triumph.repository.StoredFileRepository;
import com.triumph.security.CurrentUser;
import com.triumph.storage.FileStorageService;
import com.triumph.web.Dtos.FileInfo;
import org.springframework.core.io.Resource;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;

/**
 * Proof uploads. Faculty upload files for their own society; a file can be read back
 * only by that society's faculty or by an admin. Everyone else gets 404.
 */
@RestController
@RequestMapping("/api/files")
public class FileController {

    private final FileStorageService storage;
    private final StoredFileRepository files;
    private final CurrentUser currentUser;

    public FileController(FileStorageService storage, StoredFileRepository files, CurrentUser currentUser) {
        this.storage = storage;
        this.files = files;
        this.currentUser = currentUser;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public FileInfo upload(@RequestParam("file") MultipartFile file) {
        StoredFile saved = storage.store(file, currentUser.society());
        return new FileInfo(saved.getId(), saved.getOriginalName(), saved.getContentType(), saved.getSizeBytes());
    }

    @GetMapping("/{key}")
    public ResponseEntity<Resource> download(@PathVariable String key) {
        if (!FileStorageService.isUuid(key)) throw notFound();
        StoredFile meta = (currentUser.get().getRole() == Role.ADMIN
                ? files.findById(key)
                : files.findByIdAndSocietyId(key, currentUser.society().getId()))
                .orElseThrow(FileController::notFound);

        boolean inline = meta.getContentType().startsWith("image/");
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(meta.getContentType()))
                .contentLength(meta.getSizeBytes())
                .header(HttpHeaders.CONTENT_DISPOSITION, (inline ? ContentDisposition.inline() : ContentDisposition.attachment())
                        .filename(meta.getOriginalName(), java.nio.charset.StandardCharsets.UTF_8).build().toString())
                .header("X-Content-Type-Options", "nosniff")
                .header("Content-Security-Policy", "default-src 'none'; sandbox")
                .cacheControl(CacheControl.maxAge(Duration.ofHours(1)).cachePrivate())
                .body(storage.load(meta));
    }

    private static ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "File not found");
    }
}
