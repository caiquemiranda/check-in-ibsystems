import { zodResolver } from '@hookform/resolvers/zod'
import { type ComponentRef, useRef, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { z } from 'zod'
import { Button } from '@/components/button'
import { Notice } from '@/components/notice'
import { TextField } from '@/components/text-field'
import { useAuth } from '@/features/auth/auth-context'
import { colors, spacing, typography } from '@/theme'

const schema = z.object({
  identifier: z.string().trim().min(1, 'Informe o CPF ou a matrícula.').max(32),
  password: z.string().min(1, 'Informe a senha.').max(128),
})

type LoginForm = z.infer<typeof schema>

export default function LoginScreen() {
  const { login } = useAuth()
  const [error, setError] = useState<string | null>(null)
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null)
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(schema),
    defaultValues: { identifier: '', password: '' },
  })

  const submit = handleSubmit(async (values) => {
    setError(null)
    const result = await login(values.identifier, values.password)
    if (!result.ok) {
      setError(result.message)
    }
  })

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.safe}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Image
              source={require('../../assets/logo.png')}
              style={styles.logo}
              resizeMode="contain"
              accessibilityLabel="IBSystems"
            />
            <Text style={styles.title} accessibilityRole="header">
              Registro de ponto
            </Text>
            <Text style={styles.subtitle}>Entre com seu CPF ou matrícula.</Text>
          </View>

          <View style={styles.form}>
            {error && <Notice tone="danger" message={error} />}
            <Controller
              control={control}
              name="identifier"
              render={({ field }) => (
                <TextField
                  label="CPF ou matrícula"
                  autoCapitalize="none"
                  autoComplete="username"
                  autoCorrect={false}
                  textContentType="username"
                  returnKeyType="next"
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  onSubmitEditing={() => passwordRef.current?.focus()}
                  error={errors.identifier?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="password"
              render={({ field }) => (
                <TextField
                  ref={passwordRef}
                  label="Senha"
                  secureTextEntry
                  autoComplete="current-password"
                  textContentType="password"
                  returnKeyType="go"
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  onSubmitEditing={() => void submit()}
                  error={errors.password?.message}
                />
              )}
            />
            <Button title="Entrar" loading={isSubmitting} onPress={() => void submit()} />
            <Text style={styles.help}>
              Esqueceu a senha? Solicite a redefinição ao administrador do sistema.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, justifyContent: 'center', padding: spacing.xl, gap: spacing.xxl },
  header: { alignItems: 'center', gap: spacing.sm },
  logo: { width: 200, height: 40, marginBottom: spacing.lg },
  title: { ...typography.title, color: colors.text },
  subtitle: { ...typography.subtitle, color: colors.textMuted },
  form: { gap: spacing.lg },
  help: { ...typography.caption, color: colors.textMuted, textAlign: 'center' },
})
