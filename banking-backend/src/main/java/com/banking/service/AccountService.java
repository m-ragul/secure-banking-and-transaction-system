package com.banking.service;

import com.banking.model.Account;
import com.banking.model.User;
import com.banking.repository.AccountRepository;
import com.banking.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AccountService {
    private final AccountRepository accountRepository;
    private final UserRepository userRepository;

    public Account createAccount(Long userId) {
        User user = userRepository.findById(userId).orElseThrow();
        Account account = new Account();
        account.setUser(user);
        account.setAccountNumber("AC" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        account.setBalance(new BigDecimal("1000.00")); // Initial bonus for testing
        return accountRepository.save(account);
    }

    public List<Account> getUserAccounts(Long userId) {
        return accountRepository.findByUserId(userId);
    }
}
