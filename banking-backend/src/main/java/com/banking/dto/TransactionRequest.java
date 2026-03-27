package com.banking.dto;

import lombok.Data;
import java.math.BigDecimal;
@Data
public class TransactionRequest {
    private String destinationAccountNumber;
    private BigDecimal amount;
}
