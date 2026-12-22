package com.triumph.storage;

import com.triumph.domain.Society;
import com.triumph.domain.StoredFile;
import com.triumph.repository.StoredFileRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.Map;
import java.util.UUID;
import java.util.function.Predicate;

/**
 * Stores uploaded proof files on disk under random UUID names. Only an allow-list of
 * document and image types is accepted, and the file's leading bytes must match its
 * declared type, so a renamed executable or an HTML/SVG file with script is rejected.
 */
@Service
public class FileStorageService {

    private static final Map<String, Predicate<byte[]>> ALLOWED = Map.ofEntries(
            Map.entry("image/png", b -> startsWith(b, 0x89, 'P', 'N', 'G')),
            Map.entry("image/jpeg", b -> startsWith(b, 0xFF, 0xD8, 0xFF)),
            Map.entry("image/gif", b -> startsWith(b, 'G', 'I', 'F', '8')),
            Map.entry("image/webp", b -> startsWith(b, 'R', 'I', 'F', 'F') && b.length > 12
                    && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P'),
            Map.entry("application/pdf", b -> startsWith(b, '%', 'P', 'D', 'F')),
            Map.entry("application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                    b -> startsWith(b, 'P', 'K')),
            Map.entry("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    b -> startsWith(b, 'P', 'K')),
            Map.entry("application/msword", b -> startsWith(b, 0xD0, 0xCF, 0x11, 0xE0)),
            Map.entry("application/vnd.ms-excel", b -> startsWith(b, 0xD0, 0xCF, 0x11, 0xE0) || looksLikeText(b)),
            Map.entry("text/csv", FileStorageService::looksLikeText),
            Map.entry("text/plain", FileStorageService::looksLikeText));

    private final Path root;
    private final StoredFileRepository files;

    public FileStorageService(@Value("${app.upload-dir}") String uploadDir, StoredFileRepository files)
            throws IOException {
        this.root = Path.of(uploadDir).toAbsolutePath().normalize();
        Files.createDirectories(root);
        this.files = files;
    }

    public StoredFile store(MultipartFile upload, Society society) {
        if (upload == null || upload.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No file supplied");
        }
        String type = baseType(upload.getContentType());
        Predicate<byte[]> check = ALLOWED.get(type);
        if (check == null) {
            throw new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "File type not allowed: " + type);
        }
        byte[] bytes;
        try {
            bytes = upload.getBytes();
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not read the upload");
        }
        if (!check.test(bytes)) {
            throw new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                    "File content does not match its declared type");
        }
        StoredFile meta = new StoredFile();
        meta.setId(UUID.randomUUID().toString());
        meta.setSociety(society);
        meta.setOriginalName(cleanName(upload.getOriginalFilename()));
        meta.setContentType(type);
        meta.setSizeBytes(bytes.length);
        meta.setCreatedAt(LocalDateTime.now());
        try {
            Files.write(path(meta.getId()), bytes);
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not save the file");
        }
        return files.save(meta);
    }

    public Resource load(StoredFile meta) {
        Path p = path(meta.getId());
        if (!Files.isReadable(p)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "File is missing from storage");
        }
        return new FileSystemResource(p);
    }

    /** Removes a file's bytes and its metadata; a file that is already gone is not an error. */
    public void delete(String id) {
        try {
            Files.deleteIfExists(path(id));
        } catch (IOException e) {
            return; // keep the metadata so the next cleanup run retries
        }
        files.deleteById(id);
    }

    /** 400 unless every key refers to a file uploaded by this society. */
    public void assertOwned(Collection<String> keys, Long societyId) {
        for (String key : keys) {
            if (!isUuid(key) || files.findByIdAndSocietyId(key, societyId).isEmpty()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown file: " + key);
            }
        }
    }

    public static boolean isUuid(String s) {
        try {
            return s != null && UUID.fromString(s).toString().equals(s);
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    private Path path(String id) {
        if (!isUuid(id)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid file key");
        return root.resolve(id);
    }

    private static String baseType(String contentType) {
        if (contentType == null) return "";
        int semi = contentType.indexOf(';');
        return (semi >= 0 ? contentType.substring(0, semi) : contentType).trim().toLowerCase();
    }

    /** Keeps only the last path segment and printable characters; the name is for display only. */
    private static String cleanName(String name) {
        String n = name == null ? "file" : name.replace('\\', '/');
        n = n.substring(n.lastIndexOf('/') + 1).replaceAll("[\\p{Cntrl}]", "").trim();
        if (n.isEmpty()) n = "file";
        return n.length() > 255 ? n.substring(n.length() - 255) : n;
    }

    private static boolean startsWith(byte[] b, int... prefix) {
        if (b.length < prefix.length) return false;
        for (int i = 0; i < prefix.length; i++) {
            if ((b[i] & 0xFF) != prefix[i]) return false;
        }
        return true;
    }

    /** Plain text: no NUL bytes in the first 4 KB (any common text encoding, including Windows-1252 CSVs). */
    private static boolean looksLikeText(byte[] b) {
        int n = Math.min(b.length, 4096);
        for (int i = 0; i < n; i++) if (b[i] == 0) return false;
        return true;
    }
}
