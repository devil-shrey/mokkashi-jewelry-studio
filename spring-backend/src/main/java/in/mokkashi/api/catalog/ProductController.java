package in.mokkashi.api.catalog;

import java.util.List;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/products")
public class ProductController {
    private final ShopifyCatalogService catalog;

    public ProductController(ShopifyCatalogService catalog) {
        this.catalog = catalog;
    }

    @GetMapping
    public List<JsonNode> getProducts() {
        return catalog.getProducts();
    }

    @GetMapping("/{handle}")
    public ResponseEntity<JsonNode> getProduct(@PathVariable String handle) {
        return catalog.getProduct(handle)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}