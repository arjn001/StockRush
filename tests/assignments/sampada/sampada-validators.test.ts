import { describe, it, expect } from 'vitest';
import {
  validateEmail,
  validatePassword,
  validateUsername,
  validateConfirmPassword,
} from '../../../client/src/utils/validators';

describe('Validators Utility Functions', () => {
  describe('validateEmail', () => {
    it('should return error message when email is empty', () => {
      const result = validateEmail('');
      expect(result).toBe('Email is required');
    });

    it('should return error message for invalid email format without @', () => {
      const result = validateEmail('invalid');
      expect(result).toBe('Please provide a valid email address');
    });

    it('should return error message for invalid email format without domain extension', () => {
      const result = validateEmail('user@domain');
      expect(result).toBe('Please provide a valid email address');
    });

    it('should return null for valid email with standard format', () => {
      const result = validateEmail('user@domain.com');
      expect(result).toBeNull();
    });

    it('should return null for valid email with subdomain', () => {
      const result = validateEmail('user@mail.domain.co.uk');
      expect(result).toBeNull();
    });

    it('should return null for valid email with plus addressing', () => {
      const result = validateEmail('user+tag@domain.com');
      expect(result).toBeNull();
    });

    it('should return null for valid email with numbers', () => {
      const result = validateEmail('user123@domain456.com');
      expect(result).toBeNull();
    });

    it('should return null for valid email with hyphens in domain', () => {
      const result = validateEmail('user@my-domain.com');
      expect(result).toBeNull();
    });

    it('should return error for email with spaces', () => {
      const result = validateEmail('user @domain.com');
      expect(result).toBe('Please provide a valid email address');
    });
  });

  describe('validatePassword', () => {
    it('should return error message when password is empty', () => {
      const result = validatePassword('');
      expect(result).toBe('Password is required');
    });

    it('should return error message when password is too short', () => {
      const result = validatePassword('Short1');
      expect(result).toBe('Password must be at least 8 characters');
    });

    it('should return error when password lacks uppercase letter', () => {
      const result = validatePassword('nouppercase123');
      expect(result).toBe('Password must include an uppercase letter');
    });

    it('should return error when password lacks lowercase letter', () => {
      const result = validatePassword('NOLOWERCASE123');
      expect(result).toBe('Password must include a lowercase letter');
    });

    it('should return error when password lacks number', () => {
      const result = validatePassword('NoNumbers');
      expect(result).toBe('Password must include a number');
    });

    it('should return null for valid password with all requirements', () => {
      const result = validatePassword('ValidPass123');
      expect(result).toBeNull();
    });

    it('should return null for valid password with special requirements met', () => {
      const result = validatePassword('StrongPassword1');
      expect(result).toBeNull();
    });

    it('should return null for valid password at minimum 8 characters', () => {
      const result = validatePassword('Passw0rd');
      expect(result).toBeNull();
    });

    it('should return error for password with exactly 7 characters', () => {
      const result = validatePassword('Pass12a');
      expect(result).toBe('Password must be at least 8 characters');
    });

    it('should accept long passwords', () => {
      const result = validatePassword('VeryLongPasswordWith1234567890Numbers');
      expect(result).toBeNull();
    });
  });

  describe('validateUsername', () => {
    it('should return error message when username is empty', () => {
      const result = validateUsername('');
      expect(result).toBe('Username is required');
    });

    it('should return error when username is too short (less than 3)', () => {
      const result = validateUsername('ab');
      expect(result).toBe(
        'Username must be 3-50 characters, alphanumeric and underscores only'
      );
    });

    it('should return error when username contains special characters', () => {
      const result = validateUsername('user@name');
      expect(result).toBe(
        'Username must be 3-50 characters, alphanumeric and underscores only'
      );
    });

    it('should return error when username contains spaces', () => {
      const result = validateUsername('user name');
      expect(result).toBe(
        'Username must be 3-50 characters, alphanumeric and underscores only'
      );
    });

    it('should return null for valid username with lowercase letters', () => {
      const result = validateUsername('validuser');
      expect(result).toBeNull();
    });

    it('should return null for valid username with uppercase letters', () => {
      const result = validateUsername('ValidUser');
      expect(result).toBeNull();
    });

    it('should return null for valid username with numbers', () => {
      const result = validateUsername('user123');
      expect(result).toBeNull();
    });

    it('should return null for valid username with underscores', () => {
      const result = validateUsername('valid_user_123');
      expect(result).toBeNull();
    });

    it('should return null for valid username at minimum 3 characters', () => {
      const result = validateUsername('abc');
      expect(result).toBeNull();
    });

    it('should return null for valid username at maximum 50 characters', () => {
      const longUsername = 'a'.repeat(50);
      const result = validateUsername(longUsername);
      expect(result).toBeNull();
    });

    it('should return error for username exceeding 50 characters', () => {
      const longUsername = 'a'.repeat(51);
      const result = validateUsername(longUsername);
      expect(result).toBe(
        'Username must be 3-50 characters, alphanumeric and underscores only'
      );
    });
  });

  describe('validateConfirmPassword', () => {
    it('should return error when confirm password is empty', () => {
      const result = validateConfirmPassword('Password123', '');
      expect(result).toBe('Please confirm your password');
    });

    it('should return error when passwords do not match', () => {
      const result = validateConfirmPassword('Password123', 'Different123');
      expect(result).toBe('Passwords do not match');
    });

    it('should return null when passwords match', () => {
      const result = validateConfirmPassword('Password123', 'Password123');
      expect(result).toBeNull();
    });

    it('should return null when identical long passwords', () => {
      const longPass = 'VeryLongPasswordWith1234567890Numbers';
      const result = validateConfirmPassword(longPass, longPass);
      expect(result).toBeNull();
    });
  });
});
