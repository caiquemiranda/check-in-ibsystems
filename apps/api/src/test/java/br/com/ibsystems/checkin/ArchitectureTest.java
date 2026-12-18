package br.com.ibsystems.checkin;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static com.tngtech.archunit.library.dependencies.SlicesRuleDefinition.slices;

import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

@AnalyzeClasses(packages = "br.com.ibsystems.checkin", importOptions = ImportOption.DoNotIncludeTests.class)
class ArchitectureTest {

    @ArchTest
    static final ArchRule modulesAreFreeOfCycles =
            slices().matching("br.com.ibsystems.checkin.(*)..").should().beFreeOfCycles();

    @ArchTest
    static final ArchRule repCoreIsIsolatedFromTreatment = noClasses()
            .that()
            .resideInAPackage("..checkin.rep..")
            .should()
            .dependOnClassesThat()
            .resideInAnyPackage("..checkin.timesheet..", "..checkin.company..", "..checkin.employee..")
            .allowEmptyShould(true);

    @ArchTest
    static final ArchRule sharedDoesNotDependOnModules = noClasses()
            .that()
            .resideInAPackage("..checkin.shared..")
            .should()
            .dependOnClassesThat()
            .resideOutsideOfPackages("..checkin.shared..", "java..", "jakarta..", "org..", "io..", "com..");
}
