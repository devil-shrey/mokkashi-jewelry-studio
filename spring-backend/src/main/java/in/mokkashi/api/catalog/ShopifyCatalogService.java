package in.mokkashi.api.catalog;

import java.net.URI;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import static org.springframework.http.HttpStatus.BAD_GATEWAY;

@Service
public class ShopifyCatalogService {
    private static final String PRODUCT_FIELDS = """
            id title description handle productType tags
            priceRange { minVariantPrice { amount currencyCode } }
            images(first: 5) { edges { node { url altText } } }
            variants(first: 10) {
              edges { node { id title price { amount currencyCode } availableForSale selectedOptions { name value } } }
            }
            options { name values }
            """;

    private final RestClient restClient;
    private final String graphqlUrl;
    private final String storefrontToken;

    public ShopifyCatalogService(
            RestClient.Builder restClientBuilder,
            @Value("${shopify.store-domain}") String storeDomain,
            @Value("${shopify.api-version}") String apiVersion,
            @Value("${shopify.storefront-token}") String storefrontToken) {
        this.restClient = restClientBuilder.build();
        this.graphqlUrl = "https://%s/api/%s/graphql.json".formatted(storeDomain, apiVersion);
        this.storefrontToken = storefrontToken;
    }

    public List<JsonNode> getProducts() {
        String query = "query MokkashiProducts { products(first: 50) { edges { node { " + PRODUCT_FIELDS + " } } } }";
        JsonNode products = execute(query, Map.of()).path("data").path("products").path("edges");
        List<JsonNode> result = new ArrayList<>();
        products.forEach(edge -> result.add(edge.path("node")));
        return result;
    }

    public Optional<JsonNode> getProduct(String handle) {
        String query = "query MokkashiProduct($handle: String!) { productByHandle(handle: $handle) { " + PRODUCT_FIELDS + " } }";
        JsonNode product = execute(query, Map.of("handle", handle)).path("data").path("productByHandle");
        return product.isMissingNode() || product.isNull() ? Optional.empty() : Optional.of(product);
    }

    private JsonNode execute(String query, Map<String, String> variables) {
        JsonNode response;
        try {
            response = restClient.post()
                    .uri(URI.create(graphqlUrl))
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Shopify-Storefront-Access-Token", storefrontToken)
                    .body(Map.of("query", query, "variables", variables))
                    .retrieve()
                    .body(JsonNode.class);
        } catch (RuntimeException exception) {
            throw new ResponseStatusException(BAD_GATEWAY, "The Shopify catalog is temporarily unavailable.");
        }

        if (response == null || response.has("errors") || !response.has("data")) {
            throw new ResponseStatusException(BAD_GATEWAY, "The Shopify catalog is temporarily unavailable.");
        }
        return response;
    }
}