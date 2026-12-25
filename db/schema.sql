-- The super admin's own database. Import once in phpMyAdmin. Never share a database with a salon.

-- Your login.
CREATE TABLE IF NOT EXISTS `user` (
  `id` varchar(36) NOT NULL PRIMARY KEY,
  `name` text NOT NULL,
  `email` varchar(255) NOT NULL UNIQUE,
  `emailVerified` tinyint(1) NOT NULL DEFAULT 0,
  `image` text NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `twoFactorEnabled` tinyint(1) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `session` (
  `id` varchar(36) NOT NULL PRIMARY KEY,
  `expiresAt` datetime(3) NOT NULL,
  `token` varchar(255) NOT NULL UNIQUE,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  `ipAddress` text NULL,
  `userAgent` text NULL,
  `userId` varchar(36) NOT NULL,
  KEY `session_userId` (`userId`),
  CONSTRAINT `session_userId_fk` FOREIGN KEY (`userId`) REFERENCES `user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `account` (
  `id` varchar(36) NOT NULL PRIMARY KEY,
  `accountId` text NOT NULL,
  `providerId` text NOT NULL,
  `userId` varchar(36) NOT NULL,
  `accessToken` text NULL,
  `refreshToken` text NULL,
  `idToken` text NULL,
  `accessTokenExpiresAt` datetime(3) NULL,
  `refreshTokenExpiresAt` datetime(3) NULL,
  `scope` text NULL,
  `password` text NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  KEY `account_userId` (`userId`),
  CONSTRAINT `account_userId_fk` FOREIGN KEY (`userId`) REFERENCES `user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `verification` (
  `id` varchar(36) NOT NULL PRIMARY KEY,
  `identifier` varchar(255) NOT NULL,
  `value` text NOT NULL,
  `expiresAt` datetime(3) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY `verification_identifier` (`identifier`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `rate_limit` (
  `id` varchar(36) NOT NULL PRIMARY KEY,
  `key` varchar(255) NOT NULL UNIQUE,
  `count` int NOT NULL,
  `lastRequest` bigint NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `two_factor` (
  `id` varchar(36) NOT NULL PRIMARY KEY,
  `secret` text NOT NULL,
  `backupCodes` text NOT NULL,
  `userId` varchar(36) NOT NULL,
  `verified` tinyint(1) NOT NULL DEFAULT 1,
  `failedVerificationCount` int NOT NULL DEFAULT 0,
  `lockedUntil` datetime(3) NULL,
  KEY `two_factor_userId` (`userId`),
  CONSTRAINT `two_factor_userId_fk` FOREIGN KEY (`userId`) REFERENCES `user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `salon` (
  `id` varchar(36) NOT NULL PRIMARY KEY,
  `name` varchar(120) NOT NULL,
  -- The site's main address, with no slash at the end.
  `url` varchar(255) NOT NULL,
  -- The salon's PLATFORM_KEY, encrypted with ENCRYPTION_KEY. Empty until the first connection works.
  `keyLocked` varchar(500) NULL,
  -- A new key waiting to be put on the salon's host. It takes over once it works.
  `newKeyLocked` varchar(500) NULL,
  -- The last answer from the salon: settings and totals only, never client details.
  `snapshot` text NULL,
  `seenAt` datetime(3) NULL,
  `checkedAt` datetime(3) NULL,
  -- Why the last check failed, or empty.
  `problem` varchar(20) NOT NULL DEFAULT '',
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  -- Set when removed from the list. The salon's own site isn't touched.
  `removedAt` datetime(3) NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Everything done here, with what's needed to undo it.
CREATE TABLE IF NOT EXISTS `activity` (
  `id` varchar(36) NOT NULL PRIMARY KEY,
  `salonId` varchar(36) NULL,
  `summary` varchar(500) NOT NULL,
  `undoData` text NULL,
  `undoneAt` datetime(3) NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY `activity_createdAt` (`createdAt`),
  KEY `activity_salon` (`salonId`, `createdAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
