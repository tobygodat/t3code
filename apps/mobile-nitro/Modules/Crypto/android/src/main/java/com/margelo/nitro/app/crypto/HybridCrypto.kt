package com.margelo.nitro.app.crypto

import com.margelo.nitro.core.Promise
import java.math.BigInteger
import java.security.KeyFactory
import java.security.KeyPairGenerator
import java.security.MessageDigest
import java.security.PrivateKey
import java.security.PublicKey
import java.security.SecureRandom
import java.security.Signature
import java.security.interfaces.ECPrivateKey
import java.security.interfaces.ECPublicKey
import java.security.spec.ECGenParameterSpec
import java.security.spec.ECParameterSpec
import java.security.spec.ECPoint
import java.security.spec.ECPrivateKeySpec
import java.security.spec.ECPublicKeySpec
import java.util.UUID

class HybridCrypto : HybridCryptoSpec() {
  override fun randomUUID(): String = UUID.randomUUID().toString()

  override fun randomBytesHex(byteCount: Double): String {
    val bytes = ByteArray(byteCount.toInt())
    random.nextBytes(bytes)
    return hex(bytes)
  }

  override fun digestHex(algorithm: DigestAlgorithm, dataHex: String): String {
    val name = when (algorithm) {
      DigestAlgorithm.MD5 -> "MD5"
      DigestAlgorithm.SHA1 -> "SHA-1"
      DigestAlgorithm.SHA256 -> "SHA-256"
      DigestAlgorithm.SHA384 -> "SHA-384"
      DigestAlgorithm.SHA512 -> "SHA-512"
    }
    return hex(MessageDigest.getInstance(name).digest(bytes(dataHex)))
  }

  override fun generateP256KeyHex(): Promise<String> = Promise.parallel {
    val pair = newKeyPair()
    val point = (pair.public as ECPublicKey).w
    hex(scalar((pair.private as ECPrivateKey).s) + byteArrayOf(UNCOMPRESSED) + scalar(point.affineX) + scalar(point.affineY))
  }

  // JCA cannot derive a public point, so prove the pair by signing and verifying.
  override fun p256KeyMatches(privateKeyHex: String, publicKeyHex: String): Promise<Boolean> = Promise.parallel {
    val probe = "t3code dpop key check".toByteArray()
    val signature = Signature.getInstance(ALGORITHM).run {
      initSign(privateKey(bytes(privateKeyHex)))
      update(probe)
      sign()
    }
    Signature.getInstance(ALGORITHM).run {
      initVerify(publicKey(bytes(publicKeyHex)))
      update(probe)
      verify(signature)
    }
  }

  override fun signP256Hex(privateKeyHex: String, inputHex: String): Promise<String> = Promise.parallel {
    val der = Signature.getInstance(ALGORITHM).run {
      initSign(privateKey(bytes(privateKeyHex)))
      update(bytes(inputHex))
      sign()
    }
    hex(rawSignature(der))
  }

  companion object : HybridCryptoSpec.Companion {
    private const val SCALAR_BYTES = 32
    private const val CURVE = "secp256r1"
    private const val ALGORITHM = "SHA256withECDSA"
    private const val UNCOMPRESSED: Byte = 0x04

    private val random = SecureRandom()

    // A generated key carries the curve spec on every API level.
    private val curve: ECParameterSpec by lazy { (newKeyPair().public as ECPublicKey).params }

    override fun constructor() = HybridCrypto()

    private fun newKeyPair() = KeyPairGenerator.getInstance("EC").run {
      initialize(ECGenParameterSpec(CURVE))
      generateKeyPair()
    }

    private fun privateKey(bytes: ByteArray): PrivateKey {
      require(bytes.size == SCALAR_BYTES) { "A P-256 private key is 32 bytes." }
      return KeyFactory.getInstance("EC").generatePrivate(ECPrivateKeySpec(BigInteger(1, bytes), curve))
    }

    private fun publicKey(bytes: ByteArray): PublicKey {
      require(bytes.size == 1 + 2 * SCALAR_BYTES && bytes[0] == UNCOMPRESSED) {
        "A P-256 public key is an uncompressed point."
      }
      val x = BigInteger(1, bytes.copyOfRange(1, 1 + SCALAR_BYTES))
      val y = BigInteger(1, bytes.copyOfRange(1 + SCALAR_BYTES, bytes.size))
      return KeyFactory.getInstance("EC").generatePublic(ECPublicKeySpec(ECPoint(x, y), curve))
    }

    /** Converts JCA's DER `SEQUENCE { INTEGER r, INTEGER s }` to fixed-width `r‖s`. */
    private fun rawSignature(der: ByteArray): ByteArray {
      var offset = 0
      fun expect(tag: Int) = require(der[offset++].toInt() == tag) { "Malformed ECDSA signature." }
      fun length(): Int {
        val first = der[offset++].toInt() and 0xff
        if (first < 0x80) return first
        var length = 0
        repeat(first and 0x7f) { length = (length shl 8) or (der[offset++].toInt() and 0xff) }
        return length
      }
      fun integer(): BigInteger {
        expect(0x02)
        val length = length()
        return BigInteger(1, der.copyOfRange(offset, offset + length)).also { offset += length }
      }
      expect(0x30)
      length()
      return scalar(integer()) + scalar(integer())
    }

    /** Big-endian and left-padded to 32 bytes, without BigInteger's sign byte. */
    private fun scalar(value: BigInteger): ByteArray {
      val bytes = value.toByteArray()
      return when {
        bytes.size > SCALAR_BYTES -> bytes.copyOfRange(bytes.size - SCALAR_BYTES, bytes.size)
        else -> ByteArray(SCALAR_BYTES - bytes.size) + bytes
      }
    }

    private fun hex(bytes: ByteArray) = bytes.joinToString("") { "%02x".format(it) }

    private fun bytes(hex: String): ByteArray {
      require(hex.length % 2 == 0) { "Hex input has an odd length." }
      return ByteArray(hex.length / 2) { hex.substring(it * 2, it * 2 + 2).toInt(16).toByte() }
    }
  }
}
